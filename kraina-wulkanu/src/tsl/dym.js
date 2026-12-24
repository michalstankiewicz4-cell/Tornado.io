/* TSL: przeniesione z wersji WebGL 2 */
import { Fn, float, max, length, vec2, exp, pow, add, mul, sub, smoothstep, vec3, If, mix, normalize, min, fract, abs, struct, ivec2, select, vec4, div, dot, bool, Loop, Break, Continue } from 'three/tsl';
import { uKt, uV_l, uLf, uTs, uNz_l, uBs, uTan, lind, uDe_f, uRes, uPl, uO, uJt, uKs, uSt, uQ_l, uPix, uL_l, uLk, uBo, uHi, uPo, uPV, uPr_s, uPd_s } from '../dane.js';
import { VO } from './teren.js';
import { WC, WS, pbox } from './swiatlo.js';
import { ign } from './szum.js';
import { sunT, phM, PI, irr0 } from './atmosfera.js';


export const vel = /*@__PURE__*/ Fn( ( [ p ] ) => {

	const h = float( max( p.z.sub( 3150. ), 0. ) ).toVar(), r = float( length( p.xy.sub( VO ).sub( vec2( WC, WS ).mul( h ).mul( .10 ) ) ) ).toVar();
	const c = float( exp( pow( r.div( add( 420., mul( .24, h ) ) ), 2. ).negate() ) ).toVar();
	const vz = float( mul( 120., exp( h.negate().div( 3600. ) ) ).add( 16. ).mul( max( sub( 1., h.div( 9800. ) ), 0. ) ).mul( c ) ).toVar();
	const vx = float( add( 2.5, mul( 9.5, smoothstep( 1500., 11000., p.z.sub( 900. ) ) ) ) ).toVar();
	const v = vec3( vec2( WC, WS ).mul( vx ), vz ).toVar();
	const o = vec2( p.xy.sub( VO ) ).toVar();

	If( p.z.lessThan( 3300. ), () => {

		v.assign( mix( v, vec3( normalize( o.add( .1 ) ).mul( 14. ), 4. ), smoothstep( 500., 1100., length( o ) ) ) );

	} );

	return v;

}, { p: 'vec3', return: 'vec3' } );

export const base = /*@__PURE__*/ Fn( ( [ p, v, l ] ) => {

	const a = vec3( pbox( p.sub( v.mul( uKt ) ) ) ).toVar(), b = vec3( pbox( p.add( v.mul( sub( 6., uKt ) ) ) ) ).toVar();
	const s = float( mix( uV_l( a, 0. ).r, uV_l( b, 0. ).g, uLf ) ).toVar();
	const q = vec3( pbox( p ) ).toVar(), e = vec3( min( q, sub( 1., q ) ) ).toVar();

	return s.mul( smoothstep( 0., .03, min( e.x, min( e.y, e.z.add( .03 ) ) ) ) );

}, { p: 'vec3', v: 'vec3', l: 'float', return: 'float' } );

export const bil = /*@__PURE__*/ Fn( ( [ p, v, fp ] ) => {

	const P = float( 38. ).toVar();
	const k0 = float( fract( uTs.div( P ) ) ).toVar(), k1 = float( fract( uTs.div( P ).add( .5 ) ) ).toVar(), w = float( abs( k0.mul( 2. ).sub( 1. ) ) ).toVar();
	const a = vec3( p.sub( v.mul( P ).mul( k0.sub( .5 ) ) ) ).toVar(), b = vec3( p.sub( v.mul( P ).mul( k1.sub( .5 ) ) ).add( 731. ) ).toVar();
	a.z.mulAssign( .86 );
	b.z.mulAssign( .86 );
	const A = float( uNz_l( a.div( 2700. ), 0. ).r.mul( .62 ).add( uNz_l( a.yzx.div( 830. ), 0. ).r.mul( .38 ) ) ).toVar(), B = float( uNz_l( b.div( 2700. ), 0. ).r.mul( .62 ).add( uNz_l( b.yzx.div( 830. ), 0. ).r.mul( .38 ) ) ).toVar();
	const n = float( mix( A, B, w ) ).toVar();

	If( fp.lessThan( 16. ), () => {

		const f = float( smoothstep( 16., 5., fp ) ).toVar();
		n.assign( mix( n, n.mul( .8 ).add( mul( .2, mix( uNz_l( a.zxy.div( 260. ), 0. ).r, uNz_l( b.zxy.div( 260. ), 0. ).r, w ) ) ), f ) );

	} );

	return n;

}, { p: 'vec3', v: 'vec3', fp: 'float', return: 'float' } );

export const shape = /*@__PURE__*/ Fn( ( [ s, n ] ) => {

	const x = float( s.mul( 1.18 ) ).toVar();
	const t = float( sub( 1., n ).mul( add( .10, mul( .95, smoothstep( 0., .75, x ) ) ) ) ).toVar();
	const d = float( smoothstep( 0., .17, x.sub( t ) ) ).toVar();

	return d.mul( mix( .10, 1., smoothstep( .12, .62, s ) ) );

}, { s: 'float', n: 'float', return: 'float' } );

export const Vo = struct( {
	c: 'vec4',
	d: 'vec4'
}, 'Vo' );

export const dymF = /*@__PURE__*/ Fn( ( [ vUv, suv, fc ] ) => {

	const c = vec3( uBs.mul( vec3( vUv.mul( 2. ).sub( 1. ).mul( uTan ), - 1. ) ) ).toVar();
	const cl = float( length( c ) ).toVar();
	const d = vec3( c.div( cl ) ).toVar();
	const dv = float( lind( uDe_f( ivec2( suv.mul( uRes ) ), 0 ).r ) ).toVar();
	const ds = float( select( dv.greaterThan( 2.4e5 ), 1e6, dv.mul( cl ) ) ).toVar();
	const r_ = Vo().toVar();
	r_.get( 'c' ).assign( vec4( 0. ) );
	r_.get( 'd' ).assign( vec4( ds, 0., 0., 1. ) );

	If( uPl.lessThanEqual( 0. ), () => {

		return r_;

	} );

	const a = vec3( pbox( uO ) ).toVar(), e = vec3( pbox( uO.add( d.mul( 1000. ) ) ).sub( a ) ).toVar();
	const i = vec3( div( 1., e ) ).toVar(), t0 = vec3( a.negate().mul( i ) ).toVar(), t1 = vec3( sub( 1., a ).mul( i ) ).toVar(), mn = vec3( min( t0, t1 ) ).toVar(), mx = vec3( max( t0, t1 ) ).toVar();
	const n = float( max( max( mn.x, mn.y ), max( mn.z, 0. ) ).mul( 1000. ) ).toVar(), f = float( min( mx.x, min( mx.y, mx.z ) ).mul( 1000. ) ).toVar();
	f.assign( min( f, ds ) );

	If( f.lessThanEqual( n ), () => {

		return r_;

	} );

	const jt = float( fract( ign( fc ).add( uJt ) ) ).toVar();
	const mu = float( dot( d, uKs ) ).toVar();
	const E = vec3( sunT( 6000. ).mul( vec3( 1. ) ) ).toVar(), Es = vec3( E ).toVar();
	const ph = float( mix( phM( mu ).mul( .55 ).add( .0796 * .9 ), .0796, .35 ).mul( 4. ).mul( PI ).mul( .30 ) ).toVar();
	const Ek = vec3( irr0( 4000. ).mul( vec3( 1.16, 1., .76 ) ).add( vec3( .017, .024, .036 ) ) ).toVar();
	const t = float( n ).toVar(), T = float( 1. ).toVar(), wd = float( 0. ).toVar(), ws = float( 0. ).toVar();
	const L = vec3( 0. ).toVar();
	const big = float( uSt.mul( 3.2 ) ).toVar();
	const fine = bool( false ).toVar();
	t.addAssign( big.mul( jt ) );

	Loop( { start: 0, end: 260, name: 'k' }, () => {

		If( t.greaterThanEqual( f ).or( T.lessThan( .015 ) ), () => {

			Break();

		} );

		const p = vec3( uO.add( d.mul( t ) ) ).toVar();
		p.z.addAssign( dot( d.xy, d.xy ).mul( t ).mul( t ).div( 2. * 6371000. ) );
		const b = vec3( pbox( p ) ).toVar();
		const occ = float( max( uQ_l( b, 0. ).r, uQ_l( b, 0. ).g ) ).toVar();

		If( occ.lessThan( .012 ), () => {

			t.addAssign( max( big, t.mul( .012 ) ) );
			fine.assign( false );
			Continue();

		} );

		If( fine.not(), () => {

			fine.assign( true );
			t.subAssign( big.mul( .75 ) );
			t.assign( max( t, n ) );

		} );

		const st = float( max( uSt.mul( add( .75, mul( .6, sub( 1., smoothstep( .1, .5, occ ) ) ) ) ), t.mul( .0045 ) ) ).toVar();
		const v = vec3( vel( p ) ).toVar();
		const s = float( base( p, v, 0. ) ).toVar();

		If( s.greaterThan( .02 ), () => {

			const fp = float( t.mul( uPix ) ).toVar();
			const nz = float( bil( p, v, fp ) ).toVar();
			const dn = float( shape( s, nz ) ).toVar();

			If( dn.greaterThan( .002 ), () => {

				const tl_ = float( 0. ).toVar();

				If( uKs.z.greaterThan( .0 ), () => {

					const q = vec3( p.add( uKs.mul( 95. ) ) ).toVar();
					tl_.addAssign( shape( base( q, v, .5 ), bil( q, v, 99. ) ).mul( 110. ) );
					q.assign( p.add( uKs.mul( 260. ) ) );
					tl_.addAssign( shape( base( q, v, 1. ), bil( q, v, 99. ) ).mul( 200. ) );

				} );

				const lsh = float( max( exp( tl_.negate().mul( .016 ) ), mul( .24, exp( tl_.negate().mul( .004 ) ) ) ) ).toVar();
				const l2 = vec2( uL_l( b, 0. ).rg ).toVar();
				const ls = float( mix( l2.r, l2.g, uLf ).mul( lsh ) ).toVar();
				ls.mulAssign( smoothstep( - .04, .02, uKs.z ) );
				const m3 = float( mix( uQ_l( b, 0. ).b, uQ_l( b, 0. ).a, uLf ) ).toVar();
				const ao = float( exp( m3.negate().mul( 1.5 ) ).mul( add( .55, mul( .9, nz ).mul( nz ) ) ) ).toVar();
				const al = vec3( mix( vec3( .080, .070, .063 ), vec3( .215, .195, .178 ), smoothstep( .55, .14, s ) ) ).toVar();
				al.assign( mix( al, vec3( .190, .176, .164 ), mul( .6, smoothstep( 1500., 8000., p.z.sub( 3150. ) ) ) ) );
				al.mulAssign( add( .34, mul( .90, nz ) ).mul( .92 ) );
				const h = float( p.z.sub( 3150. ) ).toVar();
				const S = vec3( al.mul( E.mul( ls ).mul( ph ).add( Ek.mul( ao ).mul( .42 ) ) ) ).toVar();
				const dv_ = vec3( p.sub( vec3( VO, 3230. ) ) ).toVar();
				const r = float( length( dv_.xy ) ).toVar();
				const gw_ = float( exp( max( h, 0. ).negate().div( 520. ) ).mul( exp( r.negate().div( 520. ) ) ).mul( smoothstep( 2350., 3050., p.z ) ) ).toVar();
				S.addAssign( vec3( 1., .19, .022 ).mul( uLk ).mul( gw_.mul( 1.05 ).mul( add( .25, mul( 1.5, pow( sub( 1., nz ), 1.5 ) ).mul( smoothstep( 420., 60., h ) ) ) ).add( mul( .030, exp( length( dv_ ).negate().div( 1700. ) ) ) ) ) );

				If( uBo.w.greaterThan( 0. ), () => {

					const g = float( length( p.sub( uBo.xyz ) ) ).toVar();
					S.addAssign( vec3( .62, .68, 1. ).mul( uBo.w ).mul( exp( g.negate().div( 520. ) ) ).mul( .9 ) );

				} );

				const sg = float( dn.mul( .016 ) ).toVar();
				const tr = float( exp( sg.negate().mul( st ) ) ).toVar();
				const I = vec3( S.mul( sub( 1., tr ) ) ).toVar();
				L.addAssign( T.mul( I ) );
				const w = float( T.mul( sub( 1., tr ) ) ).toVar();
				wd.addAssign( w.mul( t ) );
				ws.addAssign( w );
				T.mulAssign( tr );

			} );

		} );

		t.addAssign( st );

	} );

	const A = float( sub( 1., T ) ).toVar();

	If( T.lessThan( .03 ), () => {

		A.assign( 1. );

	} );

	const o = vec4( L, A ).toVar();
	const D = float( select( ws.greaterThan( 0. ), wd.div( ws ), min( f, ds ) ) ).toVar();
	const o1 = vec4( ds, D, 0., 1. ).toVar();

	If( uHi.greaterThan( 0. ).and( ws.greaterThan( 0. ) ), () => {

		const p = vec3( uO.add( d.mul( D ) ).sub( uPo ) ).toVar();
		const q = vec4( uPV.mul( vec4( p, 1. ) ) ).toVar();
		const u = vec2( q.xy.div( q.w ).mul( .5 ).add( .5 ) ).toVar();

		If( q.w.greaterThan( 0. ).and( u.x.greaterThan( 0. ) ).and( u.x.lessThan( 1. ) ).and( u.y.greaterThan( 0. ) ).and( u.y.lessThan( 1. ) ), () => {

			const h = vec4( uPr_s( vec2( u.x, sub( 1., u.y ) ) ) ).toVar();
			const g = vec4( uPd_s( vec2( u.x, sub( 1., u.y ) ) ) ).toVar();
			const ok = float( smoothstep( .25, .05, abs( g.g.sub( D ) ).div( D ) ).mul( select( abs( g.r.sub( ds ) ).lessThan( ds.mul( .1 ).add( 50. ) ), 1., 0. ) ) ).toVar();
			o.assign( mix( o, h, uHi.mul( ok ) ) );

		} );

	} );

	r_.get( 'c' ).assign( max( o, vec4( 0. ) ) );
	r_.get( 'd' ).assign( o1 );

	return r_;

}, { vUv: 'vec2', suv: 'vec2', fc: 'vec2', return: 'Vo' } );
