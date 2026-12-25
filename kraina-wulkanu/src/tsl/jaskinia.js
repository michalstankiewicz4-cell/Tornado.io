/* TSL: przeniesione z wersji WebGL 2 */
import { Fn, vec3, min, sub, If, float, Loop, Break, clamp, vec4, length, normalize, dot, step, pow, abs, smoothstep, mix, vec2, add, mul, max, sqrt } from 'three/tsl';
import { uJo, uJw, uJs_l, uJq, uJk, uO, uPix, uD_s, uSw, uKs, uLa } from '../dane.js';
import { hgt } from './teren.js';
import { vn } from './szum.js';
import { sunT, irr, PI } from './atmosfera.js';
import { sunSh } from './swiatlo.js';
import { chSh } from './chmury.js';


export const jaS = /*@__PURE__*/ Fn( ( [ p ] ) => {

	const q = vec3( p.sub( uJo ).div( uJw ) ).toVar();
	const e = vec3( min( q, sub( 1., q ) ).mul( uJw ) ).toVar();

	If( min( e.x, min( e.y, e.z ) ).lessThan( .44 ), () => {

		return 99.;

	} );

	return uJs_l( q.mul( uJq ), 0. ).r.sub( .5 ).mul( 12. );

}, { p: 'vec3', return: 'float' } );

/* wycina w terenie wylot; ujemne = nie rysowac */

export const jaT = /*@__PURE__*/ Fn( ( [ p ] ) => {

	If( uJk.lessThan( .5 ), () => {

		return 1.;

	} );

	const s = float( jaS( p ) ).toVar();
	const o_ = float( 1. ).toVar();

	If( s.lessThan( - .35 ), () => {

		o_.assign( - 1. );

	} );

	return o_;

}, { p: 'vec3', return: 'float' } );

export const jaM = /*@__PURE__*/ Fn( ( [ o, d, mx, k ] ) => {

	const t = float( .35 ).toVar(), s = float( 1. ).toVar();

	Loop( 44, () => {

		If( t.greaterThan( mx ), () => {

			Break();

		} );

		const a = float( jaS( o.add( d.mul( t ) ) ) ).toVar();

		If( a.greaterThan( 50. ), () => {

			Break();

		} );

		a.assign( a.negate() );

		If( a.lessThan( .03 ), () => {

			s.assign( 0. );
			Break();

		} );

		s.assign( min( s, k.mul( a ).div( t ) ) );
		t.addAssign( clamp( a.mul( .9 ), .18, 6. ) );

	} );

	return clamp( s, 0., 1. );

}, { o: 'vec3', d: 'vec3', mx: 'float', k: 'float', return: 'float' } );

export const jaskF = /*@__PURE__*/ Fn( ( [ vP, vN, vQ ] ) => {

	const gz = float( hgt( vP.xy, 0. ) ).toVar();

	If( vP.z.greaterThan( gz.sub( .02 ) ), () => {

		return vec4( 0., 0., 0., - 1. );

	} );

	const P_ = vec3( vP ).toVar();
	const v = vec3( uO.sub( P_ ) ).toVar();
	const ds = float( length( v ) ).toVar();
	v.divAssign( ds );
	const fp = float( ds.mul( uPix ) ).toVar();
	const n = vec3( normalize( vN ) ).toVar();

	If( dot( n, v ).lessThan( - .25 ), () => {

		n.assign( n.negate() );

	} );

	const ao = float( vQ.x ).toVar(), l = float( vQ.y.mul( vQ.y ).mul( vQ.y ) ).toVar(), na = float( step( .4, vQ.z ) ).toVar();
	const w = vec3( pow( abs( n ), vec3( 4. ) ) ).toVar();
	w.divAssign( w.x.add( w.y ).add( w.z ) );
	const p = vec3( P_.sub( uJo ) ).toVar();
	const f0 = float( sub( 1., smoothstep( .006, .03, fp ) ) ).toVar(), f1 = float( sub( 1., smoothstep( .03, .16, fp ) ) ).toVar();
	const M = vec4( .5 ).toVar();
	const X = vec4( mix( M, uD_s( p.yz.div( 2.1 ), 0. ), f0 ) ).toVar(), Y = vec4( mix( M, uD_s( p.xz.div( 2.1 ), 0. ), f0 ) ).toVar(), Z = vec4( mix( M, uD_s( p.xy.div( 2.1 ), 0. ), f0 ) ).toVar(), X1 = vec4( mix( M, uD_s( p.yz.div( 8.3 ), 0. ), f1 ) ).toVar(), Y1 = vec4( mix( M, uD_s( p.xz.div( 8.3 ), 0. ), f1 ) ).toVar(), Z1 = vec4( mix( M, uD_s( p.xy.div( 8.3 ), 1. ), f1 ) ).toVar();
	const t0 = float( X.b.mul( w.x ).add( Y.b.mul( w.y ) ).add( Z.b.mul( w.z ) ) ).toVar(), t1 = float( X1.b.mul( w.x ).add( Y1.b.mul( w.y ) ).add( Z1.b.mul( w.z ) ) ).toVar();
	const a_ = vec2( X.rg.mul( 2. ).sub( 1. ).mul( .55 ).add( X1.rg.mul( 2. ).sub( 1. ).mul( .9 ) ) ).toVar(), b_ = vec2( Y.rg.mul( 2. ).sub( 1. ).mul( .55 ).add( Y1.rg.mul( 2. ).sub( 1. ).mul( .9 ) ) ).toVar(), c_ = vec2( Z.rg.mul( 2. ).sub( 1. ).mul( .5 ).add( Z1.rg.mul( 2. ).sub( 1. ).mul( .6 ) ) ).toVar();
	const g = vec3( vec3( 0., a_ ).mul( w.x ).add( vec3( b_.x, 0., b_.y ).mul( w.y ) ).add( vec3( c_, 0. ).mul( w.z ) ) ).toVar();
	const fd = float( smoothstep( .62, .86, n.z ).mul( sub( 1., na ) ) ).toVar();
	const n1 = vec3( normalize( n.add( g.mul( mix( .75, .34, na ) ).mul( mix( 1., .6, fd ) ) ) ) ).toVar();
	const k0 = float( vn( p.xy.mul( .07 ).add( p.z.mul( .05 ) ) ) ).toVar(), k1 = float( vn( vec2( p.x.add( p.y ), p.z.mul( .6 ) ).mul( .23 ).add( 4. ) ) ).toVar(), k2 = float( vn( vec2( p.x.sub( p.y ).mul( .9 ), p.z.mul( .09 ) ) ) ).toVar();
	const al = vec3( mix( vec3( .355, .305, .245 ), vec3( .50, .425, .325 ), smoothstep( .3, .7, k0.mul( .6 ).add( t1.mul( .4 ) ) ) ) ).toVar();
	al.assign( mix( al, vec3( .42, .245, .120 ), smoothstep( .50, .78, k1.mul( .6 ).add( k2.mul( .4 ) ) ).mul( .75 ) ) );
	al.assign( mix( al, vec3( .60, .545, .455 ), smoothstep( .55, .80, k2 ).mul( .45 ) ) );
	const nc = vec3( mix( vec3( .66, .575, .45 ), vec3( .52, .335, .175 ), smoothstep( .35, .75, k1.mul( .5 ).add( vn( vec2( p.z.mul( 1.3 ), k0.mul( 9. ) ) ).mul( .5 ) ) ) ) ).toVar();
	al.assign( mix( al, nc, na.mul( .85 ) ) );
	al.assign( mix( al, mix( vec3( .215, .155, .105 ), vec3( .33, .27, .20 ), t1 ), fd.mul( .85 ) ) );
	al.mulAssign( add( .62, mul( .76, t0 ) ) );
	const so = float( smoothstep( 2.6, .6, gz.sub( P_.z ).add( t1.sub( .5 ).mul( 2. ) ) ) ).toVar();
	al.assign( mix( al, vec3( .21, .150, .098 ).mul( add( .6, mul( .8, t0 ) ) ), so.mul( .8 ) ) );
	const wt = float( mix( add( .35, mul( .65, smoothstep( .4, .7, k2 ) ) ), 1., na ).mul( sub( 1., so ) ).mul( sub( 1., mul( .5, fd ) ) ) ).toVar();
	al.mulAssign( mix( 1., .72, wt ).mul( mix( 1., .60, smoothstep( .22, .7, l ) ) ) );
	al.assign( mix( al, vec3( .80, .835, .89 ), smoothstep( .50, .80, n.z.add( mul( .25, t1.sub( .5 ) ) ) ).mul( smoothstep( .30, .58, l.add( mul( .2, t1.sub( .5 ) ) ) ) ).mul( smoothstep( .22, .50, uSw.mul( add( 1., mul( .3, smoothstep( 900., 2400., gz ) ) ) ) ) ) ) );
	const E = vec3( sunT( gz ) ).toVar();
	const nl = float( dot( n1, uKs ) ).toVar();
	const sh = float( 0. ).toVar();

	If( nl.greaterThan( 0. ).and( uKs.z.greaterThan( .01 ) ), () => {

		sh.assign( jaM( P_.add( n.mul( .35 ) ), uKs, 200., 14. ) );

		If( sh.greaterThan( 0. ), () => {

			sh.mulAssign( sunSh( vec3( P_.xy.add( uKs.xy.mul( 60. ) ), gz.add( uKs.z.mul( 60. ) ).add( 8. ) ) ) );

		} );

	} );

	const Ek = vec3( l.mul( irr( gz ).mul( 1.05 ).add( E.mul( max( uKs.z, .0 ) ).mul( .16 ).mul( chSh( vec3( P_.xy, gz.add( 5. ) ) ) ) ) ).add( vec3( .017, .024, .036 ).mul( l ) ) ).toVar();
	const L = vec3( uLa.xyz.sub( P_ ) ).toVar();
	const r2 = float( dot( L, L ) ).toVar(), rl = float( sqrt( r2 ) ).toVar();
	L.divAssign( rl );
	const la = float( 0. ).toVar(), ll = float( max( dot( n1, L ), 0. ) ).toVar();

	If( uLa.w.greaterThan( .001 ).and( rl.lessThan( 150. ) ), () => {

		const s2 = float( jaM( P_.add( n.mul( .30 ) ), L, rl.sub( .4 ), 9. ) ).toVar();
		la.assign( uLa.w.div( r2.add( 26. ) ).mul( mix( .07, 1., s2 ) ) );

	} );

	const Cl = vec3( 1., .91, .78 ).toVar();
	const c = vec3( al.div( PI ).mul( E.mul( max( nl, 0. ) ).mul( sh ).add( Ek ).add( Cl.mul( la ).mul( ll.mul( .92 ).add( mul( .08, ao ) ) ) ) ) ).toVar();
	const hv = vec3( normalize( v.add( L ) ) ).toVar();
	const gl = float( mix( 20., 110., wt ).mul( add( .5, t0 ) ) ).toVar();
	c.addAssign( Cl.mul( la ).mul( ll ).mul( pow( max( dot( n1, hv ), 0. ), gl ) ).mul( wt ).mul( .24 ) );
	hv.assign( normalize( v.add( uKs ) ) );
	c.addAssign( E.mul( max( nl, 0. ) ).mul( sh ).mul( pow( max( dot( n1, hv ), 0. ), gl ) ).mul( wt ).mul( .14 ) );
	const Fw = float( add( .02, mul( .6, pow( sub( 1., clamp( dot( v, n1 ), 0., 1. ) ), 5. ) ) ) ).toVar();
	c.addAssign( Fw.mul( wt ).mul( l ).mul( irr( gz ) ).mul( .20 ).mul( ao ) );

	return vec4( c, 1. );

}, { vP: 'vec3', vN: 'vec3', vQ: 'vec3', return: 'vec4' } );
