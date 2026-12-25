/* TSL: przeniesione z wersji WebGL 2 */
import { Fn, If, vec4, float, vec3, normalize, vec2, abs, bool, smoothstep, length, max, mul, fract, mix, add, Loop, floor, mod, sin, sub, clamp, dot, min, pow, reflect, ivec2, select, sqrt, exp, div, Break, log2, uv } from 'three/tsl';
import { uD_s, uTm, lind, uDe_f, uO, uPix, uPn, uNu_s, uLo, uWi, uOp, uRes, uSc_s, uKs, uOr_s, uSn, uSw, uN_l, uOv, uZo, uCh, uVP, uVo_s } from '../dane.js';
import { inn, iu, hgt } from './teren.js';
import { fb, h2 } from './szum.js';
import { kra } from './slady.js';
import { sunSh } from './swiatlo.js';
import { sunT, irr, PI, air, irr0 } from './atmosfera.js';
import { zorza } from './zorza.js';
import { chK } from './chmury.js';



export const wv = /*@__PURE__*/ Fn( ( [ p, s, v ] ) => {

	return uD_s( p.sub( v.mul( uTm ) ).div( s ), 3. ).rg.mul( 2. ).sub( 1. );

}, { p: 'vec2', s: 'float', v: 'vec2', return: 'vec2' } );

export const wodaF = /*@__PURE__*/ Fn( ( [ vP, vL, px, sc, w ] ) => {

	If( vP.z.lessThanEqual( 402. ).or( vP.z.lessThan( 741.95 ).and( vP.z.greaterThan( 741. ) ).and( vP.y.greaterThan( 4e4 ) ) ).or( inn( vP.xy ).lessThan( .5 ) ), () => {

		return vec4( 0., 0., 0., - 1. );

	} );

	const ds = float( lind( uDe_f( px, 0 ).r ) ).toVar();

	If( w.greaterThan( ds.mul( 1.001 ).add( .01 ) ), () => {

		return vec4( 0., 0., 0., - 1. );

	} );

	const d = vec3( normalize( vP.sub( uO ) ) ).toVar();
	const fp = float( vL.mul( uPix ) ).toVar();
	const p = vec2( vP.xy ).toVar();

	If( uPn.lessThan( .03 ).and( abs( vP.z.sub( 742.16 ) ).lessThan( .4 ) ).and( vP.y.greaterThan( 4e4 ) ), () => {

		return vec4( 0., 0., 0., - 1. );

	} );

	const lake = bool( vP.z.greaterThan( 779.99 ).and( vP.z.lessThan( 780.01 ) ) ).toVar();
	const nu = vec2( uNu_s( iu( p ) ).rg.mul( 2. ).sub( 1. ) ).toVar();
	const fl = float( smoothstep( .15, .7, length( nu ) ) ).toVar();
	const dp0 = float( max( ds.sub( w ).mul( vL ).div( w ), 0. ).mul( max( d.z.negate(), .05 ) ) ).toVar();
	const ice = float( 0. ).toVar(), cie = float( 0. ).toVar(), krb = float( 0. ).toVar();

	If( uLo.greaterThan( .01 ), () => {

		const ni = float( fb( p.div( 430. ).add( 9. ) ).mul( .62 ).add( fb( p.div( 95. ).add( 3. ) ).mul( .26 ) ).add( mul( .10, uD_s( p.div( 130. ), 4. ).b ) ) ).toVar();
		const dw = float( max( vP.z.sub( hgt( p, 2. ) ), 0. ) ).toVar();
		const m1 = float( uLo.mul( 1.24 ).sub( .10 ).sub( mul( .58, smoothstep( 0., 55., dw ) ) ).sub( mul( .44, ni ) ).sub( mul( .50, fl ) ) ).toVar();
		ice.assign( smoothstep( 0., .030, m1 ) );
		cie.assign( smoothstep( .075, .0, m1 ) );

		If( ice.lessThan( .999 ), () => {

			const cf = float( smoothstep( - .42, - .03, m1 ).mul( smoothstep( .04, .14, uLo ) ) ).toVar();

			If( cf.greaterThan( .01 ), () => {

				const k = vec2( 0. ).toVar();

				If( fl.greaterThan( .25 ), () => {

					const t = float( uTm.mul( .045 ) ).toVar(), k0 = float( fract( t ) ).toVar(), k1 = float( fract( t.add( .5 ) ) ).toVar();
					const u = vec2( nu.mul( 1.5 ).div( .045 ) ).toVar();
					const w0 = float( smoothstep( 0., .22, k0 ).mul( smoothstep( 1., .78, k0 ) ) ).toVar(), w1 = float( smoothstep( 0., .22, k1 ).mul( smoothstep( 1., .78, k1 ) ) ).toVar();
					const a = vec2( kra( p.sub( u.mul( k0 ) ).div( 6.5 ), cf.mul( .85 ).mul( w0 ) ) ).toVar(), b = vec2( kra( p.sub( u.mul( k1 ) ).div( 6.5 ).add( 37. ), cf.mul( .85 ).mul( w1 ) ) ).toVar();
					k.assign( max( a, b.mul( b.x ) ) );

				} ).Else( () => {

					const dr = vec2( p.sub( vec2( .94, .34 ).mul( uTm ).mul( .30 ) ) ).toVar();
					const a = vec2( kra( dr.div( 31. ), cf.mul( .8 ) ) ).toVar(), b = vec2( kra( dr.div( 9. ).add( 17. ), cf.mul( .6 ) ) ).toVar();
					k.assign( a );

					If( a.x.lessThan( .5 ), () => {

						k.assign( b );

					} );

				} );

				const av = float( smoothstep( 3., 14., fp ) ).toVar();
				k.assign( mix( k, vec2( cf.mul( .55 ), .2 ), av ) );

				If( k.x.greaterThan( ice ), () => {

					krb.assign( k.y );
					cie.assign( 0. );

				} );

				ice.assign( max( ice, k.x.mul( .97 ) ) );

			} );

		} );

	} );

	const wd = vec2( .94, .34 ).toVar();
	const g = vec2( wv( p, 4.3, wd.mul( .9 ) ).mul( .5 ).add( wv( p.yx.add( 3. ), 11., wd.yx.mul( 1.3 ) ).mul( .7 ) ).add( wv( p, 37., wd.mul( 1.9 ) ).mul( .55 ) ).add( wv( p.yx, 140., wd.yx.mul( 2.6 ) ).mul( .35 ) ).mul( .105 ) ).toVar();
	g.mulAssign( add( .35, mul( .95, smoothstep( .35, .7, fb( p.div( 620. ).add( uTm.mul( .0016 ) ) ) ) ) ) );

	If( fl.greaterThan( .01 ), () => {

		const t = float( uTm.mul( .12 ) ).toVar(), k0 = float( fract( t ) ).toVar(), k1 = float( fract( t.add( .5 ) ) ).toVar(), q = float( abs( k0.mul( 2. ).sub( 1. ) ) ).toVar();
		const u = vec2( nu.mul( 2.1 ).div( .12 ) ).toVar();
		const a = vec2( wv( p.sub( u.mul( k0 ) ), 5.3, vec2( 0. ) ).add( mul( .8, wv( p.sub( u.mul( k0 ) ), 17., vec2( 0. ) ) ) ) ).toVar(), b = vec2( wv( p.sub( u.mul( k1 ) ).add( 7. ), 5.3, vec2( 0. ) ).add( mul( .8, wv( p.sub( u.mul( k1 ) ).add( 7. ), 17., vec2( 0. ) ) ) ) ).toVar();
		g.assign( mix( g, mix( a, b, q ).mul( .10 ), fl ) );

	} );

	If( abs( vP.z.sub( 742.16 ) ).lessThan( .4 ).and( p.y.greaterThan( 4e4 ) ), () => {

		g.mulAssign( .045 );

	} ).ElseIf( abs( vP.z.sub( 812. ) ).lessThan( .6 ), () => {

		g.mulAssign( .55 );

	} );

	g.mulAssign( add( .30, mul( .70, uWi ) ) );

	If( uOp.x.greaterThan( .01 ).and( fp.lessThan( .09 ) ), () => {

		const kf = float( smoothstep( .09, .03, fp ).mul( uOp.x ) ).toVar();

		Loop( 3, ( { i } ) => {

			const fi = float( i ).toVar();
			const q = vec2( p.div( add( .55, mul( .3, fi ) ) ).add( fi.mul( 17.3 ) ) ).toVar();
			const ci = vec2( floor( q ) ).toVar();
			const h = float( h2( mod( ci, 1024. ).add( fi.mul( 31. ) ) ) ).toVar();
			const tq = float( fract( uTm.mul( 1.4 ).add( h ) ) ).toVar();
			const e = vec2( fract( q ).sub( .5 ).sub( vec2( fract( h.mul( 53.7 ) ), fract( h.mul( 91.3 ) ) ).sub( .5 ).mul( .35 ) ) ).toVar();
			const rr = float( length( e ) ).toVar(), x = float( rr.sub( tq.mul( .42 ) ) ).toVar();
			g.addAssign( e.div( max( rr, .02 ) ).mul( sin( x.mul( 70. ) ) ).mul( smoothstep( .09, .0, abs( x ) ) ).mul( sub( 1., tq ) ).mul( .42 ).mul( kf ) );

		} );

	} );

	g.mulAssign( sub( 1., mul( .95, ice ) ) );
	const rg = float( clamp( max( fp.mul( .12 ), mul( .45, uOp.x ).mul( smoothstep( .02, .2, fp ) ) ), 0., 1. ) ).toVar();
	const n = vec3( normalize( vec3( g.mul( sub( 1., mul( .55, rg ) ) ), 1. ) ) ).toVar();
	const cv = float( max( dot( d.negate(), n ), .02 ) ).toVar();
	cv.assign( min( cv, 1. ) );
	const F = float( add( .02, mul( .98, pow( sub( 1., cv ), 5. ) ) ) ).toVar();
	F.assign( mix( F, add( .02, mul( .98, pow( max( sub( 1., max( d.z.negate(), .02 ).mul( .9 ) ).sub( .06 ), 0. ), 5. ) ) ), rg.mul( .6 ) ) );
	const r = vec3( reflect( d, n ) ).toVar();
	r.z.assign( max( abs( r.z ), .004 ) );
	r.assign( normalize( r ) );
	const th = float( max( ds.sub( w ).mul( vL ).div( w ), 0. ) ).toVar();
	const so = vec2( sc.add( vec2( g.x, g.y.negate() ).mul( min( th.mul( .05 ), 1. ) ).mul( .05 ).div( max( vL.mul( .02 ), 1. ) ) ) ).toVar();
	const d2 = float( lind( uDe_f( ivec2( clamp( so, vec2( 0. ), vec2( .9999 ) ).mul( uRes ) ), 0 ).r ) ).toVar();

	If( d2.lessThan( w ), () => {

		so.assign( sc );
		d2.assign( ds );

	} );

	th.assign( max( d2.sub( w ).mul( vL ).div( w ), 0. ) );
	const dep = float( th.mul( max( d.z.negate(), .05 ) ) ).toVar();
	const bed = vec3( uSc_s( so ).rgb ).toVar();
	const gla = bool( abs( vP.z.sub( 812. ) ).lessThan( .6 ) ).toVar(), pan = bool( abs( vP.z.sub( 742.16 ) ).lessThan( .4 ).and( p.y.greaterThan( 4e4 ) ) ).toVar();
	const river = float( select( lake.or( gla ).or( pan ), 0., 1. ) ).toVar();
	const K = vec3( mix( vec3( .30, .060, .050 ), vec3( .42, .22, .20 ), river ) ).toVar();

	If( gla, () => {

		K.assign( vec3( .62, .30, .26 ) );

	} );

	const cr = float( sqrt( sub( 1., sub( 1., d.z.mul( d.z ) ).div( 1.77 ) ) ) ).toVar();
	const Tw = vec3( exp( K.negate().mul( select( lake, dep.mul( add( 1., div( 1., cr ) ) ), th.mul( .55 ).add( dep.mul( .8 ) ) ) ) ) ).toVar();
	const sh = float( sunSh( vP.add( vec3( 0., 0., 3. ) ) ) ).toVar();
	const E = vec3( sunT( vP.z ).mul( max( uKs.z, 0. ) ).mul( sh ).mul( .8 ).add( irr( vP.z ) ) ).toVar();
	const wc = vec3( mix( vec3( .0085, .052, .060 ), vec3( .052, .072, .056 ), river ).mul( E ) ).toVar();

	If( gla, () => {

		wc.assign( vec3( .040, .098, .108 ).mul( E ) );

	} );

	If( p.y.greaterThan( 3e4 ).and( river.greaterThan( .5 ) ), () => {

		wc.assign( vec3( .080, .098, .092 ).mul( E ) );

	} );

	const body = vec3( bed.mul( Tw ).add( wc.mul( sub( 1., Tw ) ) ) ).toVar();
	const rc = vec3( 0 ).toVar();
	const t = float( mul( 18., add( 1., fp ) ) ).toVar(), hit = float( - 1. ).toVar(), pt = float( 0. ).toVar();
	const s = float( 1.20 ).toVar();

	Loop( 44, () => {

		const q = vec3( vP.add( r.mul( t ) ) ).toVar();

		If( q.z.greaterThan( 4400. ).or( t.greaterThan( 4e4 ) ), () => {

			Break();

		} );

		const h = float( hgt( q.xy, clamp( log2( t.mul( .012 ) ), 0., 5. ) ) ).toVar();

		If( q.z.lessThan( h ), () => {

			const a = float( pt ).toVar(), b = float( t ).toVar();

			Loop( { start: 0, end: 5, name: 'j' }, () => {

				const m = float( mul( .5, a.add( b ) ) ).toVar();
				const e = vec3( vP.add( r.mul( m ) ) ).toVar();

				If( e.z.lessThan( hgt( e.xy, clamp( log2( m.mul( .012 ) ), 0., 5. ) ) ), () => {

					b.assign( m );

				} ).Else( () => {

					a.assign( m );

				} );

			} );

			hit.assign( b );
			Break();

		} );

		pt.assign( t );
		t.mulAssign( s );

	} );

	If( hit.greaterThan( 0. ), () => {

		const q = vec3( vP.add( r.mul( hit ) ) ).toVar();
		const uv = vec2( iu( q.xy ) ).toVar();
		const ao4 = vec4( uOr_s( uv ) ).toVar();
		const al = vec3( ao4.rgb.mul( ao4.rgb ) ).toVar();
		al.assign( mix( al, vec3( .84, .865, .91 ), max( smoothstep( - 60., 170., ao4.a.mul( 5100. ).sub( 2600. ).sub( uSn ) ), smoothstep( .40, .75, uSw.mul( add( 1., mul( .3, smoothstep( 900., 2400., q.z ) ) ) ) ).mul( .9 ) ) ) );
		const e = vec2( uN_l( uv, 1. ).rg.mul( 2. ).sub( 1. ) ).toVar();
		e.mulAssign( abs( e ) );
		const nn = vec3( e, sqrt( max( sub( 1., dot( e, e ) ), .05 ) ) ).toVar();
		rc.assign( al.div( PI ).mul( sunT( q.z ).mul( max( dot( nn, uKs ), 0. ) ).mul( sunSh( q.add( vec3( e.mul( 8. ), 3. ) ) ) ).add( irr( q.z ).mul( .8 ) ).add( vec3( .004, .006, .009 ) ) ) );
		const a5 = air( r, hit, 5, 0. ).toVar();
		rc.assign( rc.mul( a5.get( 'T' ) ).add( a5.get( 'L' ).mul( mix( vec3( 1. ), vec3( .50, .40, .32 ), uOv ) ) ) );

	} ).Else( () => {

		rc.assign( air( r, 3e5, 12, 0. ).get( 'L' ) );

		If( uZo.x.greaterThan( .002 ), () => {

			rc.addAssign( zorza( r, .5, 9 ) );

		} );

		If( uCh.x.greaterThan( .01 ), () => {

			const tc = float( uCh.z.add( 250. ).sub( vP.z ).div( max( r.z, .025 ) ) ).toVar();
			const kc = float( chK( vP.xy.add( r.xy.mul( tc ) ) ) ).toVar();
			const ac = float( sub( 1., exp( kc.negate().mul( kc ).mul( 5. ).mul( uCh.y ) ) ).mul( smoothstep( 1.1e5, 4.5e4, tc ) ) ).toVar();
			ac.assign( max( ac, mul( .92, uOv ) ) );
			rc.assign( mix( rc, sunT( 4600. ).mul( add( .03, mul( .16, exp( kc.negate().mul( 2.6 ).mul( uCh.y ) ) ) ) ).add( irr0( 4000. ).mul( mix( .24, .15, uOv ) ) ), ac ) );

		} );

	} );

	If( true, () => {

		const q = vec3( vP.add( r.mul( select( hit.greaterThan( 0. ), hit, 13000. ) ) ).sub( uO ) ).toVar();

		If( hit.lessThan( 0. ).or( hit.greaterThan( 6000. ) ), () => {

			q.assign( vP.add( r.mul( 11500. ) ).sub( uO ) );
			const c = vec4( uVP.mul( vec4( q, 1. ) ) ).toVar();
			const u = vec2( c.xy.div( c.w ).mul( .5 ).add( .5 ) ).toVar();

			If( c.w.greaterThan( 0. ).and( u.x.greaterThan( .0 ) ).and( u.x.lessThan( 1. ) ).and( u.y.greaterThan( 0. ) ).and( u.y.lessThan( 1. ) ), () => {

				const pv = vec4( uVo_s( vec2( u.x, sub( 1., u.y ) ) ) ).toVar();
				const ed = float( smoothstep( 0., .05, min( min( u.x, sub( 1., u.x ) ), min( u.y, sub( 1., u.y ) ) ) ) ).toVar();
				rc.assign( mix( rc, pv.rgb.div( max( pv.a, 1e-3 ) ), pv.a.mul( ed ) ) );

			} );

		} );

	} );

	const h = vec3( normalize( uKs.sub( d ) ) ).toVar();
	const nh = float( max( dot( n, h ), 0. ) ).toVar();
	const al = float( mix( .0035, .02, rg ) ).toVar();
	const D = float( al.div( PI.mul( pow( nh.mul( nh ).mul( al.sub( 1. ) ).add( 1. ), 2. ) ) ) ).toVar();
	const vh = float( max( dot( d.negate(), h ), 0. ) ).toVar();
	const sp = vec3( sunT( vP.z ).mul( sh ).mul( min( D.mul( add( .02, mul( .98, pow( max( sub( 1., vh ), 0. ), 5. ) ) ) ).mul( .25 ).div( max( cv, .1 ) ), 14. ) ).mul( smoothstep( 0., .03, uKs.z ) ).mul( select( pan, .35, 1. ) ) ).toVar();
	const c = vec3( mix( body, rc, clamp( F, 0., 1. ) ).add( sp.mul( sub( 1., ice ) ) ) ).toVar();

	If( ice.greaterThan( .001 ), () => {

		const k0 = vec4( uD_s( p.div( 210. ), 4. ) ).toVar(), k1 = vec4( uD_s( p.div( 53. ), 4. ) ).toVar();
		const cr = float( max( smoothstep( .55, .95, k0.b ), mul( .6, smoothstep( .6, .95, k1.b ) ).mul( sub( 1., smoothstep( .4, 2., fp ) ) ) ) ).toVar();
		const ia = vec3( mix( vec3( .115, .21, .25 ), vec3( .36, .47, .52 ), smoothstep( .3, .7, fb( p.div( 140. ).add( 2. ) ) ) ) ).toVar();
		ia.assign( mix( ia, vec3( .66, .72, .75 ), cr.mul( .65 ) ) );
		const dr = float( smoothstep( .50, .66, fb( p.div( 310. ).add( vec2( 5., 1. ) ) ).mul( .75 ).add( mul( .25, fb( p.mul( vec2( .06, .021 ) ) ) ) ).add( uSw.mul( .18 ) ).sub( .04 ) ) ).toVar();
		ia.assign( mix( ia, vec3( .80, .825, .87 ), max( dr.mul( sub( 1., cie ) ), krb.mul( .75 ) ) ) );
		ia.assign( mix( ia, vec3( .085, .135, .160 ), cie.mul( .75 ) ) );
		const li = vec3( ia.div( PI ).mul( E.mul( 1.05 ).add( vec3( .017, .024, .036 ) ) ) ).toVar();
		c.assign( mix( c, mix( li, rc, clamp( F, 0., 1. ).mul( sub( 1., dr ) ).mul( .7 ) ), ice ) );

	} );

	const foam = float( smoothstep( .35, .0, dep ).mul( add( .25, mul( .5, fb( p.mul( .7 ).add( nu.mul( uTm ).mul( .0 ) ) ) ) ) ).mul( .35 ).mul( fl ) ).toVar();
	c.assign( mix( c, vec3( .55 ).div( PI ).mul( E ), foam ) );
	c.assign( mix( bed, c, select( pan, smoothstep( 0., .05, dep.sub( sub( 1., uPn ).mul( .30 ) ) ), smoothstep( 0., .25, dep ) ) ) );

	return vec4( c, vL );

}, { vP: 'vec3', vL: 'float', px: 'ivec2', sc: 'vec2', w: 'float', return: 'vec4' } );
